package com.zerothreat.service;

import com.zerothreat.service.PhotoProcessor.InvalidPhotoException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PhotoProcessorTest {

    private final PhotoProcessor processor = new PhotoProcessor();

    private static byte[] image(int width, int height, String format) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        for (int x = 0; x < width; x++) {
            for (int y = 0; y < height; y++) {
                image.setRGB(x, y, (x < width / 2 ? Color.RED : Color.BLUE).getRGB());
            }
        }
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, format, output);
        return output.toByteArray();
    }

    @ParameterizedTest
    @ValueSource(strings = { "png", "jpeg" })
    void alwaysProducesTheSameSquareJpeg(String format) throws IOException {
        byte[] result = processor.toSquareJpeg(image(900, 300, format));
        BufferedImage read = ImageIO.read(new ByteArrayInputStream(result));
        assertThat(read.getWidth()).isEqualTo(PhotoProcessor.SIZE);
        assertThat(read.getHeight()).isEqualTo(PhotoProcessor.SIZE);
        assertThat(result[0]).isEqualTo((byte) 0xFF);
        assertThat(result[1]).isEqualTo((byte) 0xD8);
    }

    @Test
    void dropsWhateverFollowsTheImage() throws IOException {
        byte[] picture = image(64, 64, "png");
        byte[] hidden = "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8);
        byte[] upload = new byte[picture.length + hidden.length];
        System.arraycopy(picture, 0, upload, 0, picture.length);
        System.arraycopy(hidden, 0, upload, picture.length, hidden.length);
        assertThat(new String(processor.toSquareJpeg(upload), StandardCharsets.ISO_8859_1)).doesNotContain("script");
    }

    @Test
    void refusesGiganticImagesAndOtherFormats() throws IOException {
        byte[] tooWide = image(4097, 2, "png");
        byte[] gif = image(32, 32, "gif");
        assertThatThrownBy(() -> processor.toSquareJpeg(tooWide)).isInstanceOf(InvalidPhotoException.class);
        assertThatThrownBy(() -> processor.toSquareJpeg(gif)).isInstanceOf(InvalidPhotoException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = { "", "not an image", "<svg xmlns='http://www.w3.org/2000/svg'/>" })
    void refusesAnythingElse(String content) {
        assertThatThrownBy(() -> processor.toSquareJpeg(content.getBytes(StandardCharsets.UTF_8)))
                .isInstanceOf(InvalidPhotoException.class);
    }

    @Test
    void refusesATruncatedImage() throws IOException {
        byte[] picture = image(200, 200, "png");
        byte[] cut = java.util.Arrays.copyOf(picture, 40);
        assertThatThrownBy(() -> processor.toSquareJpeg(cut)).isInstanceOf(InvalidPhotoException.class);
    }
}
